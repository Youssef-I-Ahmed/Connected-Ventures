import { SlugPage, slugMetadata, slugs } from '../../../slug-page';
export const generateStaticParams = slugs;
export const generateMetadata = slugMetadata('ar');
export default SlugPage;
